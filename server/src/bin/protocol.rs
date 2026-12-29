use std::fs;

use spb_server::javascript::{EXAMPLES_PATH, MODULE_PATH, examples, module};

fn main() -> std::io::Result<()> {
    fs::write(MODULE_PATH, module())?;
    fs::write(EXAMPLES_PATH, examples())
}
