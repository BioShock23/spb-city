use std::f32::consts::{PI, TAU};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Malformed;

#[derive(Debug, Clone, PartialEq)]
pub enum Shape {
    Plain(&'static str),
    List(Box<Shape>),
    Choice {
        name: &'static str,
        options: Vec<String>,
    },
    Record {
        name: &'static str,
        fields: Vec<(&'static str, Shape)>,
    },
}

pub trait Wire: Sized {
    fn write(&self, out: &mut Vec<u8>);
    fn read(input: &mut &[u8]) -> Result<Self, Malformed>;
    fn shape() -> Shape;
}

fn take<'a>(input: &mut &'a [u8], length: usize) -> Result<&'a [u8], Malformed> {
    let (head, rest) = input.split_at_checked(length).ok_or(Malformed)?;
    *input = rest;
    Ok(head)
}

macro_rules! number {
    ($($type:ident),*) => {$(
        impl Wire for $type {
            fn write(&self, out: &mut Vec<u8>) {
                out.extend(self.to_le_bytes());
            }
            fn read(input: &mut &[u8]) -> Result<Self, Malformed> {
                let bytes = take(input, size_of::<$type>())?;
                Ok($type::from_le_bytes(bytes.try_into().map_err(|_| Malformed)?))
            }
            fn shape() -> Shape {
                Shape::Plain(stringify!($type))
            }
        }
    )*};
}
number!(u8, u16, f32, f64);

impl Wire for bool {
    fn write(&self, out: &mut Vec<u8>) {
        out.push((*self).into());
    }
    fn read(input: &mut &[u8]) -> Result<Self, Malformed> {
        match u8::read(input)? {
            0 => Ok(false),
            1 => Ok(true),
            _ => Err(Malformed),
        }
    }
    fn shape() -> Shape {
        Shape::Plain("bool")
    }
}

impl Wire for String {
    fn write(&self, out: &mut Vec<u8>) {
        let length = self.floor_char_boundary(u8::MAX.into());
        out.push(length as u8);
        out.extend(&self.as_bytes()[..length]);
    }
    fn read(input: &mut &[u8]) -> Result<Self, Malformed> {
        let length = u8::read(input)?;
        let bytes = take(input, length.into())?;
        String::from_utf8(bytes.to_vec()).map_err(|_| Malformed)
    }
    fn shape() -> Shape {
        Shape::Plain("text")
    }
}

impl<T: Wire> Wire for Vec<T> {
    fn write(&self, out: &mut Vec<u8>) {
        let length = self.len().min(u16::MAX.into());
        (length as u16).write(out);
        self[..length].iter().for_each(|item| item.write(out));
    }
    fn read(input: &mut &[u8]) -> Result<Self, Malformed> {
        let length = u16::read(input)?;
        (0..length).map(|_| T::read(input)).collect()
    }
    fn shape() -> Shape {
        Shape::List(Box::new(T::shape()))
    }
}

const STEPS: f32 = 65536.0;

#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct Angle(pub f32);

impl Wire for Angle {
    fn write(&self, out: &mut Vec<u8>) {
        let step = (self.0.rem_euclid(TAU) / TAU * STEPS).round() as u32;
        (step as u16).write(out);
    }
    fn read(input: &mut &[u8]) -> Result<Self, Malformed> {
        let angle = f32::from(u16::read(input)?) / STEPS * TAU;
        Ok(Self(if angle > PI { angle - TAU } else { angle }))
    }
    fn shape() -> Shape {
        Shape::Plain("angle")
    }
}

macro_rules! record {
    ($(#[$meta:meta])* $name:ident { $($field:ident: $type:ty),* $(,)? }) => {
        $(#[$meta])*
        #[derive(Debug, Clone, PartialEq)]
        pub struct $name { $(pub $field: $type),* }

        // У сообщения без полей читать и писать нечего.
        #[allow(unused_variables)]
        impl $crate::wire::Wire for $name {
            fn write(&self, out: &mut Vec<u8>) {
                $($crate::wire::Wire::write(&self.$field, out);)*
            }
            fn read(input: &mut &[u8]) -> Result<Self, $crate::wire::Malformed> {
                Ok(Self { $($field: $crate::wire::Wire::read(input)?),* })
            }
            fn shape() -> $crate::wire::Shape {
                $crate::wire::Shape::Record {
                    name: stringify!($name),
                    fields: vec![$((stringify!($field), <$type as $crate::wire::Wire>::shape())),*],
                }
            }
        }
    };
}

macro_rules! choice {
    ($name:ident { $($option:ident),* $(,)? }) => {
        #[derive(Debug, Clone, Copy, PartialEq, Eq)]
        pub enum $name { $($option),* }

        impl $name {
            const ALL: &[Self] = &[$(Self::$option),*];
        }

        impl $crate::wire::Wire for $name {
            fn write(&self, out: &mut Vec<u8>) {
                out.push(*self as u8);
            }
            fn read(input: &mut &[u8]) -> Result<Self, $crate::wire::Malformed> {
                let index = u8::read(input)?;
                Self::ALL.get(usize::from(index)).copied().ok_or($crate::wire::Malformed)
            }
            fn shape() -> $crate::wire::Shape {
                $crate::wire::Shape::Choice {
                    name: stringify!($name),
                    options: vec![$(stringify!($option).to_lowercase()),*],
                }
            }
        }
    };
}

macro_rules! messages {
    ($name:ident { $($code:literal => $kind:ident($body:ty)),* $(,)? }) => {
        #[derive(Debug, Clone, PartialEq)]
        pub enum $name { $($kind($body)),* }

        impl $name {
            pub fn encode(&self) -> Vec<u8> {
                let mut out = Vec::new();
                match self {
                    $(Self::$kind(body) => {
                        out.push($code);
                        $crate::wire::Wire::write(body, &mut out);
                    })*
                }
                out
            }

            pub fn decode(mut bytes: &[u8]) -> Result<Self, $crate::wire::Malformed> {
                let input = &mut bytes;
                let message = match <u8 as $crate::wire::Wire>::read(input)? {
                    $($code => Self::$kind($crate::wire::Wire::read(input)?),)*
                    _ => return Err($crate::wire::Malformed),
                };
                if input.is_empty() { Ok(message) } else { Err($crate::wire::Malformed) }
            }

            pub fn catalog() -> Vec<(u8, String, $crate::wire::Shape)> {
                vec![$(($code, stringify!($kind).to_lowercase(), <$body as $crate::wire::Wire>::shape())),*]
            }
        }
    };
}

pub(crate) use {choice, messages, record};

#[cfg(test)]
mod tests {
    use super::*;

    fn round_trip<T: Wire>(value: &T) -> T {
        let mut bytes = Vec::new();
        value.write(&mut bytes);
        let input = &mut bytes.as_slice();
        let read = T::read(input).unwrap();
        assert!(input.is_empty());
        read
    }

    #[test]
    fn angle_survives_any_number_of_turns() {
        for angle in [-20.0_f32, -PI, -0.5, 0.0, 1.0, 3.0, TAU, 50.0] {
            let Angle(read) = round_trip(&Angle(angle));
            assert!(
                (read.sin() - angle.sin()).abs() < 1e-3 && (read.cos() - angle.cos()).abs() < 1e-3,
                "{angle}"
            );
        }
    }

    #[test]
    fn long_text_is_cut_between_letters() {
        let read = round_trip(&"ы".repeat(200));
        assert_eq!(read, "ы".repeat(127));
    }

    #[test]
    fn list_longer_than_input_is_malformed() {
        assert_eq!(Vec::<f64>::read(&mut [255, 255, 0].as_slice()), Err(Malformed));
    }
}
